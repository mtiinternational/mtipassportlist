const sqlite3 = require('sqlite3').verbose()
const path = require('path')

const DB_PATH = path.join(__dirname, 'passports.db')
const db = new sqlite3.Database(DB_PATH)

function init(){
  db.run(`CREATE TABLE IF NOT EXISTS passports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    passportNumber TEXT,
    dob TEXT,
    issueDate TEXT,
    expiryDate TEXT,
    visaType TEXT,
    country TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`)
}

function all(callback){
  db.all('SELECT * FROM passports ORDER BY id', callback)
}

function get(id, callback){
  db.get('SELECT * FROM passports WHERE id = ?', [id], callback)
}

function create(item, callback){
  const stmt = db.prepare(`INSERT INTO passports (name, passportNumber, dob, issueDate, expiryDate, visaType, country) VALUES (?,?,?,?,?,?,?)`)
  stmt.run([item.name, item.passportNumber, item.dob, item.issueDate, item.expiryDate, item.visaType, item.country], function(err){
    callback(err, {id: this.lastID})
  })
}

function update(id, item, callback){
  db.run(`UPDATE passports SET name=?, passportNumber=?, dob=?, issueDate=?, expiryDate=?, visaType=?, country=? WHERE id=?`,
    [item.name, item.passportNumber, item.dob, item.issueDate, item.expiryDate, item.visaType, item.country, id], function(err){
      callback(err)
    })
}

function remove(id, callback){
  db.run('DELETE FROM passports WHERE id=?', [id], function(err){ callback(err) })
}

function importMany(arr, callback){
  const stmt = db.prepare(`INSERT INTO passports (name, passportNumber, dob, issueDate, expiryDate, visaType, country) VALUES (?,?,?,?,?,?,?)`)
  db.serialize(() => {
    arr.forEach(item => {
      stmt.run([item.name, item.passportNumber, item.dob || '', item.issueDate || '', item.expiryDate || '', item.visaType || '', item.country || ''])
    })
    stmt.finalize(err => callback(err))
  })
}

module.exports = { init, all, get, create, update, remove, importMany }
