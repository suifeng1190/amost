import {requireSession,mountShell} from './shell.js';
import {mountDirectory} from './resource-directory.js?v=20261201-wheel2';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
