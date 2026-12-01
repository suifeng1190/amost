import {requireSession,mountShell} from './shell.js';
import {mountDirectory} from './resource-directory.js?v=20261201-bugs1';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
