locals {
  # Object keys are flat: "<prefix>/<yyyy-MM-dd>-<uuid>.json" (prefix baked
  # into the S3 integration URI, leaf filename comes from a validated
  # querystring param). Flat (no nested slashes) avoids API GW %2F encoding.
  contact_prefix    = "messages"
  subscribe_prefix  = "subscribers"
  # objectKey must be exactly yyyy-MM-dd-<uuid>.json to block traversal.
  object_key_regex  = "^[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9a-fA-F-]{36}\\.json$"
}

# ---------- S3 buckets (private, SSE-S3, versioned, lifecycle) ----------
resource "aws_s3_bucket" "messages" {
  bucket = "${var.name_prefix}-messages"
}
resource "aws_s3_bucket" "subscribers" {
  bucket = "${var.name_prefix}-subscribers"
}

resource "aws_s3_bucket_public_access_block" "messages" {
  bucket                  = aws_s3_bucket.messages.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
resource "aws_s3_bucket_public_access_block" "subscribers" {
  bucket                  = aws_s3_bucket.subscribers.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "messages" {
  bucket = aws_s3_bucket.messages.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}
resource "aws_s3_bucket_server_side_encryption_configuration" "subscribers" {
  bucket = aws_s3_bucket.subscribers.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_versioning" "messages" {
  bucket = aws_s3_bucket.messages.id
  versioning_configuration { status = "Enabled" }
}
resource "aws_s3_bucket_versioning" "subscribers" {
  bucket = aws_s3_bucket.subscribers.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_lifecycle_configuration" "messages" {
  bucket = aws_s3_bucket.messages.id
  rule {
    id     = "cleanup"
    status = "Enabled"
    filter {}
    noncurrent_version_expiration { noncurrent_days = 30 }
    abort_incomplete_multipart_upload { days_after_initiation = 7 }
  }
}
resource "aws_s3_bucket_lifecycle_configuration" "subscribers" {
  bucket = aws_s3_bucket.subscribers.id
  rule {
    id     = "cleanup"
    status = "Enabled"
    filter {}
    noncurrent_version_expiration { noncurrent_days = 30 }
    abort_incomplete_multipart_upload { days_after_initiation = 7 }
  }
}

# ---------- IAM role assumed by API Gateway (PutObject only) ----------
data "aws_iam_policy_document" "assume_role" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["apigateway.amazonaws.com"]
    }
  }
}
resource "aws_iam_role" "apigw_s3" {
  name               = "${var.name_prefix}-apigw-put"
  assume_role_policy = data.aws_iam_policy_document.assume_role.json
}

data "aws_iam_policy_document" "put_only" {
  statement {
    actions   = ["s3:PutObject"]
    resources = [
      "${aws_s3_bucket.messages.arn}/${local.contact_prefix}/*",
      "${aws_s3_bucket.subscribers.arn}/${local.subscribe_prefix}/*",
    ]
  }
}
resource "aws_iam_role_policy" "put_only" {
  name   = "put-only"
  role   = aws_iam_role.apigw_s3.id
  policy = data.aws_iam_policy_document.put_only.json
}

# ---------- REST API ----------
resource "aws_api_gateway_rest_api" "forms" {
  name        = "${var.name_prefix}-api"
  description = "Contact + newsletter form ingestion to S3"
}

# CORS preflight response model shared by OPTIONS + POST success
resource "aws_api_gateway_method_response" "contact_post_200" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.contact.id
  http_method = "POST"
  status_code = "200"
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin" = true
  }
  depends_on = [aws_api_gateway_method.contact_post]
}
resource "aws_api_gateway_method_response" "subscribe_post_200" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.subscribe.id
  http_method = "POST"
  status_code = "200"
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin" = true
  }
  depends_on = [aws_api_gateway_method.subscribe_post]
}

# resources /contact and /subscribe
resource "aws_api_gateway_resource" "contact" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  parent_id   = aws_api_gateway_rest_api.forms.root_resource_id
  path_part   = "contact"
}
resource "aws_api_gateway_resource" "subscribe" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  parent_id   = aws_api_gateway_rest_api.forms.root_resource_id
  path_part   = "subscribe"
}

# ---- /contact POST ----
resource "aws_api_gateway_method" "contact_post" {
  rest_api_id   = aws_api_gateway_rest_api.forms.id
  resource_id   = aws_api_gateway_resource.contact.id
  http_method   = "POST"
  authorization = "NONE"
  request_parameters = {
    "method.request.querystring.objectKey" = true
  }
  request_validator_id = aws_api_gateway_request_validator.contact.id
}

resource "aws_api_gateway_request_validator" "contact" {
  name                        = "contact-objectkey"
  rest_api_id                 = aws_api_gateway_rest_api.forms.id
  validate_request_parameters = true
}

resource "aws_api_gateway_integration" "contact_post" {
  rest_api_id             = aws_api_gateway_rest_api.forms.id
  resource_id             = aws_api_gateway_resource.contact.id
  http_method             = aws_api_gateway_method.contact_post.http_method
  type                    = "AWS"
  integration_http_method = "PUT"
  uri = "arn:aws:apigateway:${var.region}:s3:path/${aws_s3_bucket.messages.bucket}/${local.contact_prefix}/{objectKey}"
  credentials             = aws_iam_role.apigw_s3.arn
  passthrough_behavior    = "WHEN_NO_MATCH"
  request_parameters = {
    "integration.request.path.objectKey"   = "method.request.querystring.objectKey"
    "integration.request.header.Content-Type" = "'application/json'"
  }
}
resource "aws_api_gateway_integration_response" "contact_post" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.contact.id
  http_method = aws_api_gateway_method.contact_post.http_method
  status_code = aws_api_gateway_method_response.contact_post_200.status_code
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin" = "'${var.cors_origin}'"
  }
  depends_on = [aws_api_gateway_integration.contact_post]
}

# ---- /subscribe POST ----
resource "aws_api_gateway_method" "subscribe_post" {
  rest_api_id   = aws_api_gateway_rest_api.forms.id
  resource_id   = aws_api_gateway_resource.subscribe.id
  http_method   = "POST"
  authorization = "NONE"
  request_parameters = {
    "method.request.querystring.objectKey" = true
  }
  request_validator_id = aws_api_gateway_request_validator.subscribe.id
}
resource "aws_api_gateway_request_validator" "subscribe" {
  name                        = "subscribe-objectkey"
  rest_api_id                 = aws_api_gateway_rest_api.forms.id
  validate_request_parameters = true
}
resource "aws_api_gateway_integration" "subscribe_post" {
  rest_api_id             = aws_api_gateway_rest_api.forms.id
  resource_id             = aws_api_gateway_resource.subscribe.id
  http_method             = aws_api_gateway_method.subscribe_post.http_method
  type                    = "AWS"
  integration_http_method = "PUT"
  uri = "arn:aws:apigateway:${var.region}:s3:path/${aws_s3_bucket.subscribers.bucket}/${local.subscribe_prefix}/{objectKey}"
  credentials             = aws_iam_role.apigw_s3.arn
  passthrough_behavior    = "WHEN_NO_MATCH"
  request_parameters = {
    "integration.request.path.objectKey"   = "method.request.querystring.objectKey"
    "integration.request.header.Content-Type" = "'application/json'"
  }
}
resource "aws_api_gateway_integration_response" "subscribe_post" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.subscribe.id
  http_method = aws_api_gateway_method.subscribe_post.http_method
  status_code = aws_api_gateway_method_response.subscribe_post_200.status_code
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin" = "'${var.cors_origin}'"
  }
  depends_on = [aws_api_gateway_integration.subscribe_post]
}

# ---- OPTIONS (CORS preflight) MOCK on both resources ----
resource "aws_api_gateway_method" "contact_options" {
  rest_api_id   = aws_api_gateway_rest_api.forms.id
  resource_id   = aws_api_gateway_resource.contact.id
  http_method   = "OPTIONS"
  authorization = "NONE"
}
resource "aws_api_gateway_integration" "contact_options" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.contact.id
  http_method = aws_api_gateway_method.contact_options.http_method
  type        = "MOCK"
  request_templates = {
    "application/json" = "{\"statusCode\": 200}"
  }
}
resource "aws_api_gateway_method_response" "contact_options_200" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.contact.id
  http_method = "OPTIONS"
  status_code = "200"
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = true
    "method.response.header.Access-Control-Allow-Methods" = true
    "method.response.header.Access-Control-Allow-Headers" = true
  }
  depends_on = [aws_api_gateway_method.contact_options]
}
resource "aws_api_gateway_integration_response" "contact_options" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.contact.id
  http_method = aws_api_gateway_method.contact_options.http_method
  status_code = "200"
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = "'${var.cors_origin}'"
    "method.response.header.Access-Control-Allow-Methods" = "'POST,OPTIONS'"
    "method.response.header.Access-Control-Allow-Headers" = "'Content-Type'"
  }
  depends_on = [aws_api_gateway_integration.contact_options]
}

resource "aws_api_gateway_method" "subscribe_options" {
  rest_api_id   = aws_api_gateway_rest_api.forms.id
  resource_id   = aws_api_gateway_resource.subscribe.id
  http_method   = "OPTIONS"
  authorization = "NONE"
}
resource "aws_api_gateway_integration" "subscribe_options" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.subscribe.id
  http_method = aws_api_gateway_method.subscribe_options.http_method
  type        = "MOCK"
  request_templates = {
    "application/json" = "{\"statusCode\": 200}"
  }
}
resource "aws_api_gateway_method_response" "subscribe_options_200" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.subscribe.id
  http_method = "OPTIONS"
  status_code = "200"
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = true
    "method.response.header.Access-Control-Allow-Methods" = true
    "method.response.header.Access-Control-Allow-Headers" = true
  }
  depends_on = [aws_api_gateway_method.subscribe_options]
}
resource "aws_api_gateway_integration_response" "subscribe_options" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  resource_id = aws_api_gateway_resource.subscribe.id
  http_method = aws_api_gateway_method.subscribe_options.http_method
  status_code = "200"
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"  = "'${var.cors_origin}'"
    "method.response.header.Access-Control-Allow-Methods" = "'POST,OPTIONS'"
    "method.response.header.Access-Control-Allow-Headers" = "'Content-Type'"
  }
  depends_on = [aws_api_gateway_integration.subscribe_options]
}

# ---- deployment + stage with throttling ----
resource "aws_api_gateway_deployment" "forms" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  triggers = {
    redeploy = md5(join(",", [
      var.cors_origin,
      tostring(aws_api_gateway_integration.contact_post.id),
      tostring(aws_api_gateway_integration.subscribe_post.id),
      tostring(aws_api_gateway_integration.contact_options.id),
      tostring(aws_api_gateway_integration.subscribe_options.id),
    ]))
  }
  lifecycle {
    create_before_destroy = true
  }
  depends_on = [
    aws_api_gateway_integration_response.contact_post,
    aws_api_gateway_integration_response.subscribe_post,
    aws_api_gateway_integration_response.contact_options,
    aws_api_gateway_integration_response.subscribe_options,
  ]
}

resource "aws_api_gateway_stage" "prod" {
  deployment_id = aws_api_gateway_deployment.forms.id
  rest_api_id   = aws_api_gateway_rest_api.forms.id
  stage_name    = "prod"
}

resource "aws_api_gateway_method_settings" "all" {
  rest_api_id = aws_api_gateway_rest_api.forms.id
  stage_name  = aws_api_gateway_stage.prod.stage_name
  method_path = "*/*"
  settings {
    throttling_burst_limit = 10
    throttling_rate_limit  = 5
  }
}

# ---------- email notifications on new submissions ----------
data "archive_file" "notify" {
  type        = "zip"
  source_file = "${path.module}/notify/index.py"
  output_path = "${path.module}/.build/notify.zip"
}

resource "aws_sesv2_email_identity" "notify" {
  email_identity       = var.personal_email
  configuration_set_name = aws_sesv2_configuration_set.notify.configuration_set_name
}

resource "aws_sesv2_configuration_set" "notify" {
  configuration_set_name = "dctm-forms-notify"
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "notify" {
  name               = "dctm-forms-notify"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

data "aws_iam_policy_document" "notify" {
  statement {
    actions   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["arn:aws:logs:*:*:*"]
  }
  statement {
    actions   = ["s3:GetObject"]
    resources = [
      "${aws_s3_bucket.messages.arn}/*",
      "${aws_s3_bucket.subscribers.arn}/*",
    ]
  }
  statement {
    actions   = ["ses:SendEmail", "ses:SendRawEmail"]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "notify" {
  name   = "notify"
  role   = aws_iam_role.notify.id
  policy = data.aws_iam_policy_document.notify.json
}

resource "aws_lambda_function" "notify" {
  function_name = "dctm-forms-notify"
  role          = aws_iam_role.notify.arn
  runtime       = "python3.12"
  handler       = "index.handler"
  filename      = data.archive_file.notify.output_path
  source_code_hash = data.archive_file.notify.output_base64sha256
  timeout       = 15
  environment {
    variables = {
      NOTIFY_EMAIL = var.personal_email
      MAIL_FROM    = var.mail_from
    }
  }
}

resource "aws_lambda_permission" "notify_messages" {
  statement_id  = "s3-messages"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.notify.function_name
  principal     = "s3.amazonaws.com"
  source_arn    = aws_s3_bucket.messages.arn
}

resource "aws_lambda_permission" "notify_subscribers" {
  statement_id  = "s3-subscribers"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.notify.function_name
  principal     = "s3.amazonaws.com"
  source_arn    = aws_s3_bucket.subscribers.arn
}

resource "aws_s3_bucket_notification" "messages" {
  bucket = aws_s3_bucket.messages.id
  lambda_function {
    lambda_function_arn = aws_lambda_function.notify.arn
    events              = ["s3:ObjectCreated:*"]
    filter_prefix       = "messages/"
  }
  depends_on = [aws_lambda_permission.notify_messages]
}

resource "aws_s3_bucket_notification" "subscribers" {
  bucket = aws_s3_bucket.subscribers.id
  lambda_function {
    lambda_function_arn = aws_lambda_function.notify.arn
    events              = ["s3:ObjectCreated:*"]
    filter_prefix       = "subscribers/"
  }
  depends_on = [aws_lambda_permission.notify_subscribers]
}
