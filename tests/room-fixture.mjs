import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'

// Local D1 adapter for the real room worker, shared by protocol and browser tests.
export function roomFixture(){
  const sql=new DatabaseSync(':memory:')
  sql.exec(readFileSync('rooms/0000_rooms.sql','utf8'))
  const db={prepare:q=>({bind:(...args)=>({
    first:()=>sql.prepare(q).get(...args),
    run:()=>({meta:sql.prepare(q).run(...args)})
  })})}
  return {db,sql}
}
