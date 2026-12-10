variable "region" {
  type    = string
  default = "us-east-1"
}

variable "name_prefix" {
  type    = string
  default = "dctm-forms"
}

variable "cors_origin" {
  type    = string
  default = "https://docodethatmatters.com"
}

variable "personal_email" {
  type      = string
  sensitive = true
}

variable "mail_from" {
  type    = string
  default = "no-reply@docodethatmatters.com"
}
