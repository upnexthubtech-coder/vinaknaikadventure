const mongoose = require('mongoose');
const Grid = require('gridfs-stream');

let gfs, gridfsBucket;

const initGridFS = () => {
  const conn = mongoose.connection;
  
  conn.once('open', () => {
    gridfsBucket = new mongoose.mongo.GridFSBucket(conn.db, {
      bucketName: 'uploads'
    });
    
    gfs = Grid(conn.db, mongoose.mongo);
    gfs.collection('uploads');
    
    console.log('GridFS initialized');
  });
};

const getGFS = () => gfs;
const getGridFSBucket = () => gridfsBucket;

module.exports = { initGridFS, getGFS, getGridFSBucket };