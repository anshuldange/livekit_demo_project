package com.demo.livekit.dto;

import lombok.Data;

@Data
public class JoinRoomRequest {

    private String id;
    private String userName;
    private String password;
}
