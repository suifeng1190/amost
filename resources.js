import {requireSession,mountShell} from './shell.js?v=20261202-workspace23';
import {mountDirectory} from './resource-directory.js?v=lessons-1';

// Login returns to resources.html without the fragment.
const resumeKey='withwind.tutorial-return';
if(requireSession()){
  try{
    const resume=sessionStorage.getItem(resumeKey);
    sessionStorage.removeItem(resumeKey);
    if(!location.hash&&/^#tutorials(\/[a-z]+)?$/.test(resume))
      history.replaceState(null,'',resume);
  }catch{}
  mountShell('resources');
  mountDirectory();
}else if(/^#tutorials(\/[a-z]+)?$/.test(location.hash)){
  try{sessionStorage.setItem(resumeKey,location.hash);}catch{}
}
