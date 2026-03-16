package com.demo.livekit.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class ParticipantResponse {

    private String userName;
    private LocalDateTime joinedAt;


}
