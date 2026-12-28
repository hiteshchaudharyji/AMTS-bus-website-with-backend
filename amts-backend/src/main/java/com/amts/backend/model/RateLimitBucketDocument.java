package com.amts.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "rate_limit_buckets")
public class RateLimitBucketDocument {

    @Id
    private String key;

    private int count;

    @Indexed(expireAfterSeconds = 0)
    private Instant expiresAt;

    public RateLimitBucketDocument() {}

    public RateLimitBucketDocument(String key, int count, Instant expiresAt) {
        this.key = key;
        this.count = count;
        this.expiresAt = expiresAt;
    }

    public String getKey() { return key; }
    public void setKey(String key) { this.key = key; }

    public int getCount() { return count; }
    public void setCount(int count) { this.count = count; }

    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
}
