package com.amts.backend.repository;

import com.amts.backend.model.RouteDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RouteRepository extends MongoRepository<RouteDocument, String> {
}
