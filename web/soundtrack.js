// The site streams these MP3s on demand. The offline builder inlines the same files.
export const soundtrack = [
  'glass_slide_skirmish',
  'cold_iron_maneuver',
  'siege_at_sector_four',
  'vector_of_conquest',
  'calculated_breach',
  'terminal_infiltration',
  'containment_protocol',
  'cold_logic_of_war'
].map(title=>({id:title,title,url:'music/'+title+'.mp3'}))
