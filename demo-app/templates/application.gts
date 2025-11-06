import { pageTitle } from 'ember-page-title';
//import sanitizeHtml from 'sanitize-html';

const greeting = 'hello';
//const greeting = sanitizeHtml('hello');

<template>
  {{pageTitle "Demo App"}}

  <h1>Welcome to ember!</h1>

  {{greeting}}, world!
</template>
