const express = require('express');
const bcrypt = require('bcryptjs');
const app = express();
const port = process.env.HASH_SERVICE_PORT || 4000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.post('/hash', async (req, res) => {
  try {
    const password = (req.body && (req.body.password || req.body.pass)) || '';
    if (!password) return res.status(400).json({ error: 'password required' });
    const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
    const hash = await bcrypt.hash(password, rounds);
    // Return nested `response.result.hash` shape to be compatible with Xano's api.request parsing
    return res.json({ response: { result: { hash } } });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'hash failure' });
  }
});

app.get('/', (req, res) => res.send('Hash service running'));

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Hash service listening on port ${port}`);
});
