package com.amts.backend.security;

import com.amts.backend.model.RateLimitBucketDocument;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class LoginRateLimiter {

    private final MongoTemplate mongoTemplate;

    public LoginRateLimiter(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    public record Decision(boolean allowed, long retryAfterSeconds) {}

    public Decision checkAndRecord(String key, int maxAttempts, long windowSeconds) {
        Instant now = Instant.now();
        Instant newExpiry = now.plusSeconds(windowSeconds);

        // First clear expired bucket if the window has already elapsed (Mongo TTL reaper runs ~every 60s)
        Query expiredQuery = Query.query(Criteria.where("_id").is(key).and("expiresAt").lte(now));
        mongoTemplate.remove(expiredQuery, RateLimitBucketDocument.class);

        Query query = Query.query(Criteria.where("_id").is(key));
        Update update = new Update()
                .inc("count", 1)
                .setOnInsert("expiresAt", newExpiry);
        FindAndModifyOptions options = FindAndModifyOptions.options().returnNew(true).upsert(true);

        RateLimitBucketDocument bucket;
        try {
            bucket = mongoTemplate.findAndModify(query, update, options, RateLimitBucketDocument.class);
        } catch (DuplicateKeyException ex) {
            // Concurrent upsert race on brand-new bucket; retry atomic increment once
            bucket = mongoTemplate.findAndModify(
                    query,
                    new Update().inc("count", 1),
                    FindAndModifyOptions.options().returnNew(true),
                    RateLimitBucketDocument.class
            );
        }

        if (bucket == null) {
            return new Decision(true, 0L);
        }
        if (bucket.getCount() > maxAttempts) {
            long retryAfter = bucket.getExpiresAt() != null
                    ? Math.max(1L, Duration.between(now, bucket.getExpiresAt()).getSeconds())
                    : windowSeconds;
            return new Decision(false, retryAfter);
        }
        return new Decision(true, 0L);
    }

    public void reset(String key) {
        mongoTemplate.remove(Query.query(Criteria.where("_id").is(key)), RateLimitBucketDocument.class);
    }
}
