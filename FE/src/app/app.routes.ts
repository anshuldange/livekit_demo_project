import { Routes } from '@angular/router';
import { JoinRoomComponent } from './join-room/join-room.component';
import { MeetingRoomComponent } from './meeting-room/meeting-room.component';

export const routes: Routes = [

  { path: '', component: JoinRoomComponent },

  { path: 'meeting', component: MeetingRoomComponent }

];