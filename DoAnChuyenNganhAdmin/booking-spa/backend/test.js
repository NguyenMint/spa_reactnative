const express = require('express');
const mysql = require('mysql2');
require('dotenv').config();
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const multer = require('multer'); // Import multer
const cloudinary = require('cloudinary').v2;  // Import Cloudinary
const fs = require('fs');  // Import fs to check and create the 'uploads' directory if necessary

const app = express();
// app.use(bodyparser.json());
app.use(cors());

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});
db.connect();

app.get('/spa_booking', (req, res)=>{
    var sql = "select * from users";
    db.query(sql, (err, kq)=>{
        if(err) throw err;
        console.log(kq);
        res.send(kq);
    });
})

app.listen(5500, '192.168.88.157',()=>{
    console.log("Server dang chay");
})