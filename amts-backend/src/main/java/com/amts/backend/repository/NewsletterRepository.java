package com.amts.backend.repository;

import com.amts.backend.model.NewsletterSubscriberDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface NewsletterRepository extends MongoRepository<NewsletterSubscriberDocument, String> {
}
