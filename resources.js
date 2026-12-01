import {requireSession,mountShell} from './shell.js?v=20261201-sync3';
import {mountDirectory} from './resource-directory.js?v=20261201-sync3';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
