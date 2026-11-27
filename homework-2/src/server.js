'use strict';

const app = require('./app');

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Support ticket system listening on http://localhost:${port}`));
