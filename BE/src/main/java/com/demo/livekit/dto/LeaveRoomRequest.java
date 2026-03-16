package com.demo.livekit.dto;

import lombok.Data;

@Data
public class LeaveRoomRequest {

    private String roomId;
    private String userName;

}
