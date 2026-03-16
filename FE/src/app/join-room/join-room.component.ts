import { Component, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-join-room',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './join-room.component.html',
  styleUrls: ['./join-room.component.css']
})
export class JoinRoomComponent {

  name = "";
  room = "";
  isCreating = false;
  isPrivate = false;
  password = "";

  isJoiningPrivate = false;
  joinPassword = "";
  joinErrorMessage = "";

  constructor(private router: Router, private cdr: ChangeDetectorRef) { }

  async join() {
    if (!this.name || !this.room) return;
    this.joinErrorMessage = "";

    const requestBody: any = {
      id: this.room,
      userName: this.name
    };

    if (this.isJoiningPrivate && this.joinPassword) {
      requestBody.password = this.joinPassword;
    }

    try {
      const response = await fetch("http://192.168.0.70:8080/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.joinErrorMessage = "Error joining room: " + (errorText || response.statusText);
        this.cdr.detectChanges();
        return;
      }

      const data = await response.json();

      if (data.passwordRequired && !data.invalidPassword) {
        this.isJoiningPrivate = true;
        this.joinErrorMessage = data.message || "Password required to join this room";
        this.cdr.detectChanges();
        return;
      }

      if (data.invalidPassword) {
        this.joinErrorMessage = data.message || "Invalid password";
        this.cdr.detectChanges();
        return;
      }

      if (data.token) {
        this.router.navigate(['/meeting'], {
          queryParams: {
            name: this.name,
            room: data.roomId,
            token: data.token
          }
        });
      }

    } catch (error) {
      console.error("Error calling backend:", error);
      this.joinErrorMessage = "Network error. Please try again.";
      this.cdr.detectChanges();
    }
  }

  startCreating() {
    this.isCreating = true;
  }

  cancelCreating() {
    this.isCreating = false;
    this.isPrivate = false;
    this.password = "";
  }

  async confirmCreate() {
    if (!this.name) return;
    this.joinErrorMessage = "";

    // Auto-generate a room if not provided
    const roomName = this.room || 'room-' + Math.random().toString(36).substring(2, 8);

    const createRequestBody: any = {
      roomName: roomName,
      createdBy: this.name,
      isPrivate: this.isPrivate
    };

    if (this.isPrivate) {
      createRequestBody.password = this.password;
    }

    try {
      const response = await fetch("http://192.168.0.70:8080/api/rooms/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(createRequestBody)
      });

      if (!response.ok) {
        const err = await response.text();
        this.joinErrorMessage = "Failed to create room: " + err;
        this.cdr.detectChanges();
        return;
      }

      const createdRoom = await response.json();

      // Auto-join the created room
      const joinRequestBody: any = {
        id: createdRoom.id,
        userName: this.name
      };

      if (this.isPrivate && this.password) {
        joinRequestBody.password = this.password;
      }

      const joinResponse = await fetch("http://192.168.0.70:8080/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(joinRequestBody)
      });

      if (joinResponse.ok) {
        const joinData = await joinResponse.json();
        if (joinData.token) {
          this.router.navigate(['/meeting'], {
            queryParams: {
              name: this.name,
              room: joinData.roomName,
              token: joinData.token
            }
          });
        }
      } else {
        this.joinErrorMessage = "Room created, but failed to join automatically.";
        this.cdr.detectChanges();
      }
    } catch (error) {
      console.error("Error calling backend:", error);
      this.joinErrorMessage = "Network error while creating room.";
      this.cdr.detectChanges();
    }
  }

}