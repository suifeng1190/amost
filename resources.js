import {requireSession,mountShell} from './shell.js?v=20261201-res8';
import {mountDirectory} from './resource-directory.js?v=20261201-res8';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
