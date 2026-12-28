package com.amts.backend.repository;

import com.amts.backend.model.TicketDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketRepository extends MongoRepository<TicketDocument, String> {
    List<TicketDocument> findByOwnerUserId(String ownerUserId);
}
