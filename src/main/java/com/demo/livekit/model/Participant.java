package com.demo.livekit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
public class Participant {

    @Id
    @GeneratedValue
    private Long id;

    private String roomId;

    private String userName;

    private LocalDateTime joinedAt;

    private LocalDateTime leftAt;

    private String role;
}