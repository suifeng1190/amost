import {requireSession,mountShell} from './shell.js?v=20261201-brand7';
import {mountDirectory} from './resource-directory.js?v=20261201-box6';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
