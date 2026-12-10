import json
import os

import boto3

ses = boto3.client("ses")
NOTIFY_EMAIL = os.environ["NOTIFY_EMAIL"]
MAIL_FROM = os.environ["MAIL_FROM"]


def handler(event, context):
    for record in event["Records"]:
        bucket = record["s3"]["bucket"]["name"]
        key = record["s3"]["object"]["key"]
        obj = boto3.client("s3").get_object(Bucket=bucket, Key=key)
        body = obj["Body"].read().decode("utf-8", errors="replace")
        try:
            data = json.loads(body)
        except Exception:
            data = {"raw": body}
        if "subscribers" in bucket:
            subject = "DCTM: new newsletter signup"
            text = f"New subscriber: {data.get('email', '?')}\n\nbucket: {bucket}\nkey: {key}"
        else:
            subject = "DCTM: new contact message"
            text = (
                f"From: {data.get('email', '?')}\n\n"
                f"{data.get('message', '')}\n\n"
                f"bucket: {bucket}\nkey: {key}"
            )
        ses.send_email(
            Source=MAIL_FROM,
            Destination={"ToAddresses": [NOTIFY_EMAIL]},
            Message={
                "Subject": {"Data": subject},
                "Body": {"Text": {"Data": text}},
            },
        )
    return {"ok": True}