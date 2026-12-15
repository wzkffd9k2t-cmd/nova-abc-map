import json,re,csv,io,subprocess,urllib.parse
d=json.load(open('final.json'))
CITY={33:'Manassas',35:'Stafford',36:'Gainesville',39:'Bristow',40:'Sterling',41:'Herndon',42:'Alexandria',45:'Springfield',49:'Arlington',54:'Aldie',55:'Manassas',61:'Sterling',64:'Fredericksburg',73:'Ashburn',76:'Falls Church',78:'Woodbridge',80:'Alexandria',81:'Arlington',82:'Sterling',83:'Falls Church',84:'Fairfax',85:'Oakton',90:'Fairfax',93:'Alexandria',94:'Aldie',99:'Herndon',109:'Arlington',111:'Clifton',119:'Alexandria',120:'Alexandria',127:'Herndon',131:'Alexandria',133:'Manassas',136:'Leesburg',166:'Leesburg',168:'Arlington',170:'Herndon',181:'Middleburg',183:'Fredericksburg',200:'Stafford',203:'Alexandria',210:'Reston',212:'Falls Church',215:'Arlington',219:'Vienna',224:'Centreville',228:'Alexandria',231:'Vienna',234:'Springfield',235:'Alexandria',236:'Annandale',241:'Fairfax',248:'Arlington',260:'Falls Church',264:'Dumfries',267:'McLean',268:'Springfield',271:'Woodbridge',273:'Lorton',286:'Gainesville',294:'Falls Church',295:'Manassas',301:'Dale City',316:'Dumfries',317:'Fairfax',319:'Arlington',322:'Centreville',323:'Purcellville',346:'Falls Church',352:'Herndon',353:'Woodbridge',357:'Reston',362:'Sterling',367:'Ashburn',368:'Fairfax',369:'Falls Church',371:'Burke',372:'Alexandria',374:'Arlington',375:'Woodbridge',378:'Arlington',380:'Alexandria',384:'Chantilly',385:'Fairfax',393:'Fairfax',397:'Alexandria',406:'Stafford',412:'Stafford',418:'Sterling',419:'Springfield',421:'Fairfax',424:'Ashburn',425:'Alexandria',438:'Alexandria',439:'Woodbridge',443:'Haymarket',523:'Great Falls',529:'Alexandria',530:'Leesburg',531:'Lovettsville'}
EXP=[(r'\bTkp\.',' Turnpike'),(r'\bSqu?\.',' Square'),(r'\bSqr\.',' Square'),(r'\bCrl\.',' Circle'),(r'\bPlz\.',' Plaza'),(r'\bCtr\.',' Center'),(r'\bPk\.',' Pike'),(r'\bPkwy\.',' Parkway'),(r'\bShp\.',' Shopping')]
def clean(a):
    a=re.sub(r'#\S+|Suites?$','',a).strip(' ,')
    a=re.sub(r'^(\d+)-?[A-Z]\b',r'\1',a)      # 7263-B -> 7263
    a=re.sub(r'^(\d+)[A-Z]\b',r'\1',a)
    a=re.sub(r'^(\d+)-\d+\b',r'\1',a)
    for p,r in EXP: a=re.sub(p,r,a)
    return re.sub(r'\s+',' ',a).strip()
out=io.StringIO(); w=csv.writer(out)
for e in d['keep']:
    y=e['years']['2025']; w.writerow([e['store'],clean(y['addr']),CITY[e['store']],'VA',''])
open('batch.csv','w').write(out.getvalue())
