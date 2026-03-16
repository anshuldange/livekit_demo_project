package com.demo.livekit.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class JoinRoomResponse {

    private String token;
    private String roomName;
    private String roomId;
    private Boolean passwordRequired;
    private Boolean invalidPassword;
    private String message;

}