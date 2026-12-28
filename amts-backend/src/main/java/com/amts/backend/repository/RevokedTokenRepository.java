package com.amts.backend.repository;

import com.amts.backend.model.RevokedTokenDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RevokedTokenRepository extends MongoRepository<RevokedTokenDocument, String> {
}
