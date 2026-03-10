package com.demo.livekit.dto;

import lombok.Data;

@Data
public class CreateRoomRequest {

    private String roomName;
    private String createdBy;
    private Boolean isPrivate;
    private String password;
}
