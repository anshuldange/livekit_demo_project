package com.demo.livekit.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
public class Room {

    @Id
    private String id;

    private String roomName;

    private String createdBy;

    private Boolean isPrivate;

    private String password;

    private LocalDateTime createdAt;

    private String status;
}