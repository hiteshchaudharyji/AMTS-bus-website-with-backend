package com.amts.backend.repository;

import com.amts.backend.model.BusDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BusRepository extends MongoRepository<BusDocument, String> {
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
}
