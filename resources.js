import {requireSession,mountShell} from './shell.js?v=20261202-workspace23';
import {mountDirectory} from './resource-directory.js?v=clients-3a';

if(requireSession()){
  mountShell('resources');
  mountDirectory();
}
