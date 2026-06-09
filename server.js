const express = require('express')
const cors = require('cors')
const multer = require('multer')
const upload = multer()
const path = require('path')
const fs = require('fs')
const db = require('./db')

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

db.init()

app.get('/api/ping', (req,res)=> res.json({ok:true}))

app.get('/api/passports', (req,res)=>{
  db.all((err, rows)=>{
    if(err) return res.status(500).json({error:err.message})
    res.json(rows)
  })
})

app.post('/api/passports', (req,res)=>{
  db.create(req.body, (err, info)=>{
    if(err) return res.status(500).json({error:err.message})
    db.get(info.id, (err2, row)=>{ if(err2) return res.status(500).json({error:err2.message}); res.json(row) })
  })
})

app.put('/api/passports/:id', (req,res)=>{
  const id = Number(req.params.id)
  db.update(id, req.body, (err)=>{
    if(err) return res.status(500).json({error:err.message})
    db.get(id, (err2,row)=>{ if(err2) return res.status(500).json({error:err2.message}); res.json(row) })
  })
})

app.delete('/api/passports/:id', (req,res)=>{
  const id = Number(req.params.id)
  db.remove(id, err=>{ if(err) return res.status(500).json({error:err.message}); res.json({ok:true}) })
})

app.post('/api/import', upload.single('file'), (req,res)=>{
  try{
    const content = req.file ? req.file.buffer.toString() : req.body.data
    const parsed = JSON.parse(content)
    if(!Array.isArray(parsed)) throw new Error('Invalid format')
    db.importMany(parsed, err=>{ if(err) return res.status(500).json({error:err.message}); res.json({imported: parsed.length}) })
  }catch(err){ res.status(400).json({error:err.message}) }
})

app.get('/api/export', (req,res)=>{
  db.all((err, rows)=>{
    if(err) return res.status(500).json({error:err.message})
    res.setHeader('Content-Disposition','attachment; filename=passports.json')
    res.json(rows)
  })
})

// serve static files (frontend)
app.use(express.static(path.join(__dirname)))

app.listen(PORT, ()=> console.log('Server running on', PORT))
