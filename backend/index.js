
const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const cors = require('cors')
const data = require('./dummy.json')

const app = express();
const ib= 10
const port = 5010;

app.use(cors({
  origin: "http://localhost:4200",
  credentials: true
}));

app.use(bodyParser.json());

const accessTokenSecret = 'your-access-token-secret';
const refreshTokenSecret = 'your-refresh-token-secret';

const users = {
  'testuser': 'testpassword'
};

let refreshTokens = [];

app.post('/login', (req, res) => {
    console.log(req.body, 'this is get')
    const { email, password } = req.body;
    const findUser = data.find(item => {
      return item.email === email && item.password === password
    })
    const username = email
    if (findUser) {
        const accessToken = jwt.sign({ findUser }, accessTokenSecret, { expiresIn: '20m' });
        const refreshToken = jwt.sign({ findUser }, refreshTokenSecret);

        refreshTokens.push(refreshToken);

        res.json({
          accessToken,
          refreshToken,
          findUser,
        });
    } else {
        res.status(401).send('Username or password incorrect');
    }
});

app.post('/refresh', (req, res) => {
    const { token } = req.body;

    if (!token) {
        return res.sendStatus(401);
    }

    if (!refreshTokens.includes(token)) {
        return res.sendStatus(403);
    }

    jwt.verify(token, refreshTokenSecret, (err, user) => {
        if (err) {
            return res.sendStatus(403);
        }

        const accessToken = jwt.sign({ username: user.username }, accessTokenSecret, { expiresIn: '20m' });

        res.json({
            accessToken
        });
    });
});

const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (authHeader) {
        const token = authHeader.split(' ')[1];

        jwt.verify(token, accessTokenSecret, (err, user) => {
            if (err) {
                return res.sendStatus(403);
            }

            req.user = user;
            next();
        });
    } else {
        res.sendStatus(401);
    }
};

app.get('/profile', authenticateJWT, (req, res) => {
    res.json(req.user);
});

app.listen(port, () => {
    console.log(`Mock auth server listening at http://localhost:${port}`);
});
