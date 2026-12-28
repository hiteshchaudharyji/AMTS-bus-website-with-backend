package com.amts.backend.repository;

import com.amts.backend.model.PassDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PassRepository extends MongoRepository<PassDocument, String> {
    List<PassDocument> findByStatus(String status);
    List<PassDocument> findByOwnerUserId(String ownerUserId);
    List<PassDocument> findByOwnerUserIdIsNullAndEmailIgnoreCase(String email);
}
