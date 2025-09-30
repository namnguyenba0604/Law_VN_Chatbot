const { Sequelize } = require('sequelize');
const config = require('./index');

async function checkDatabaseConnection() {
    const sequelize = new Sequelize(config[process.env.ENVIRONMENT || 'development']);

    try {
        await sequelize.authenticate();
        console.log('✅ Kết nối database thành công!');
        
        // Kiểm tra database có tồn tại không
        const [results] = await sequelize.query('SHOW DATABASES');
        const databases = results.map(result => result.Database);
        
        if (databases.includes(config[process.env.ENVIRONMENT || 'development'].database)) {
            console.log(`✅ Database "${config[process.env.ENVIRONMENT || 'development'].database}" đã tồn tại`);
        } else {
            console.log(`❌ Database "${config[process.env.ENVIRONMENT || 'development'].database}" chưa tồn tại`);
            console.log('Các database hiện có:', databases.join(', '));
        }
    } catch (error) {
        console.error('❌ Không thể kết nối đến database:', error.message);
        console.log('\nThông tin kết nối hiện tại:');
        console.log('Host:', config[process.env.ENVIRONMENT || 'development'].host);
        console.log('Port:', config[process.env.ENVIRONMENT || 'development'].port);
        console.log('Database:', config[process.env.ENVIRONMENT || 'development'].database);
        console.log('Username:', config[process.env.ENVIRONMENT || 'development'].username);
    } finally {
        await sequelize.close();
    }
}

// Chạy kiểm tra kết nối
checkDatabaseConnection(); 