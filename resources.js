import {requireSession,mountShell} from './shell.js?v=20261202-workspace23';
import {mountDirectory} from './resource-directory.js?v=orbit-2';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
