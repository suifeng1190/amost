import {requireSession,mountShell} from './shell.js';
import {mountDirectory} from './resource-directory.js';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
