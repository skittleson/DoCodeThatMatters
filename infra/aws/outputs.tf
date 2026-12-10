output "api_base_url" {
  value = "${aws_api_gateway_stage.prod.invoke_url}"
}
output "contact_invoke_url" {
  value = "${aws_api_gateway_stage.prod.invoke_url}/contact"
}
output "subscribe_invoke_url" {
  value = "${aws_api_gateway_stage.prod.invoke_url}/subscribe"
}
output "messages_bucket" {
  value = aws_s3_bucket.messages.bucket
}
output "subscribers_bucket" {
  value = aws_s3_bucket.subscribers.bucket
}
