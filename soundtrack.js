// The first recording loads during startup. The offline builder inlines the entire album.
export const soundtrack = [
  ['glass_slide_skirmish',3270358,'b4d3e88d71139221246769f206033ae242d7b53632bfe7169592e06bbfddd4c1'],
  ['cold_iron_maneuver',2229640,'5a4691b0ec614a36da692120d36317a4384a60c3ebc419ec112d1cc40b3f40fc'],
  ['siege_at_sector_four',3018956,'65488bae1eb3f744fdf24c69a12d43783cfb53a26f71b8917b3240a6e85168ba'],
  ['vector_of_conquest',4383174,'eedcb98e93f43997455b1c437815d53f3cdf8c2e8cf27b4746079de2d595ef11'],
  ['calculated_breach',4310449,'d9556f5febe94090ad58eb7471e6844a31779480d2f2cea0a61513ef53d9994a'],
  ['terminal_infiltration',3008298,'f8fb1c21e98da773483a4374202fd9ba09929ec874d0c3e4b6fc3cff1dc4c031'],
  ['containment_protocol',3842753,'b98f9e629543943762359a0ff9a854a6145f5d0c93bc21a368343fb1d0f38665'],
  ['colony_under_glass',4202616,'0e415d7529acc0de88c8696686b42ea4e370c7a8b6055e3b3136f55573dff09b'],
  ['pathogen_protocol',4260294,'0cd4a9bcc6d37c6ef9eac4a9a9638a0c924f21c94bd38fbe820534d2f6a46c30'],
  ['last_colony_standing',4208885,'47113706bde796b45ce21c6785c129c0c35e49f5ae0712cc74c85df7152a9e2e'],
  ['colony_collapse',4329258,'5b341578e1b4ed6056320bf19793d838cdde6071f10f189dd30cc253850a9f6e'],
  ['hydraulic_siege',2901091,'f3097ddba37ec1c1005576a2a033f9b05312e9c6e48cc6410510bdcd7c08d0d9'],
  ['pathogen_s_march',4341796,'c2704c0b2513a11efcbf9e84e2392ff6c8c85c6dd05f7c333c8547b8c046b0ac'],
  ['cold_logic_of_war',4301672,'5ea1f9bcd1e9da8c01c489d1790d56aa840a861f9db71a0309a7f4758cf2ee69']
].map(([title,bytes,sha256])=>({id:title,title,url:'music/'+title+'.mp3',bytes,sha256}))
