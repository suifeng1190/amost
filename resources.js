import {requireSession,mountShell} from './shell.js?v=20261201-c3ui11';
import {mountDirectory} from './resource-directory.js?v=20261201-install17';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
