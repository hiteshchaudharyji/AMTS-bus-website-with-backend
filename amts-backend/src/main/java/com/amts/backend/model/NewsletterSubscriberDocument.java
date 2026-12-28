package com.amts.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "newsletter_subscribers")
public class NewsletterSubscriberDocument {

    @Id
    private String email;
    private String subscribedAt;

    public NewsletterSubscriberDocument() {}

    public NewsletterSubscriberDocument(String email, String subscribedAt) {
        this.email = email;
        this.subscribedAt = subscribedAt;
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getSubscribedAt() { return subscribedAt; }
    public void setSubscribedAt(String subscribedAt) { this.subscribedAt = subscribedAt; }
}
