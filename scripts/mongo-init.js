// MongoDB初始化脚本
// 创建数据库和集合，设置索引

// 切换到应用数据库
db = db.getSiblingDB('joinai-vibe-coding');

// 创建用户集合并设置索引
db.createCollection('users');
db.users.createIndex({ "username": 1 }, { unique: true });
db.users.createIndex({ "email": 1 }, { sparse: true });

// 创建项目集合并设置索引
db.createCollection('projects');
db.projects.createIndex({ "user_id": 1 });
db.projects.createIndex({ "_createdAt": -1 });
db.projects.createIndex({ "user_id": 1, "_createdAt": -1 });

print('MongoDB初始化完成');
print('- 创建了users集合，设置了username唯一索引');
print('- 创建了projects集合，设置了user_id和时间索引');
