import { NextResponse } from "next/server"
import { PutObjectCommand, ListBucketsCommand } from "@aws-sdk/client-s3"
import { createR2Client, R2_BUCKET } from "@/lib/storage/r2"

export async function GET() {
  const result: Record<string, unknown> = {
    account: process.env.R2_ACCOUNT_ID,
    bucket: R2_BUCKET,
    accessKeyIdLength: process.env.R2_ACCESS_KEY_ID?.length ?? 0,
    secretAccessKeyLength: process.env.R2_SECRET_ACCESS_KEY?.length ?? 0,
  }

  const client = createR2Client()

  try {
    const list = await client.send(new ListBucketsCommand({}))
    result.listBuckets = { ok: true, buckets: list.Buckets?.map((b) => b.Name) }
  } catch (err) {
    result.listBuckets = { ok: false, name: (err as Error).name, message: (err as Error).message }
  }

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: "diagnostic-test.txt",
        Body: "diagnostic",
        ContentType: "text/plain",
      })
    )
    result.putObject = { ok: true }
  } catch (err) {
    result.putObject = { ok: false, name: (err as Error).name, message: (err as Error).message }
  }

  return NextResponse.json(result)
}
