'use strict'

/** @type {import('@adonisjs/framework/src/Env')} */
const Env = use('Env')

const user_id = 'id_cim';
const user_password = 'ds_password';
const model_patch = 'App/Models/User';

module.exports = {
    /*
    |--------------------------------------------------------------------------
    | Authenticator
    |--------------------------------------------------------------------------
    |
    | Authentication is a combination of serializer and scheme with extra
    | config to define on how to authenticate a user.
    |
    | Available Schemes - basic, session, jwt, api
    | Available Serializers - lucid, database
    |
    */
    authenticator: 'jwt',

    /*
    |--------------------------------------------------------------------------
    | Session
    |--------------------------------------------------------------------------
    |
    | Session authenticator makes use of sessions to authenticate a user.
    | Session authentication is always persistent.
    |
    */
    session: {
        serializer: 'lucid',
        model: model_patch,
        scheme: 'session',
        uid: user_id,
        password: user_password
    },

    /*
    |--------------------------------------------------------------------------
    | Basic Auth
    |--------------------------------------------------------------------------
    |
    | The basic auth authenticator uses basic auth header to authenticate a
    | user.
    |
    | NOTE:
    | This scheme is not persistent and users are supposed to pass
    | login credentials on each request.
    |
    */
    basic: {
        serializer: 'lucid',
        model: model_patch,
        scheme: 'basic',
        uid: user_id,
        password: user_password
    },

    /*
    |--------------------------------------------------------------------------
    | Jwt
    |--------------------------------------------------------------------------
    |
    | The jwt authenticator works by passing a jwt token on each HTTP request
    | via HTTP `Authorization` header.
    |
    */
    jwt: {
        serializer: 'lucid',
        model: model_patch,
        scheme: 'jwt',
        uid: user_id,
        password: user_password,
        options: {
            secret: Env.get('APP_KEY'),
            expiresIn: '8h', // (Opcional) Tempo de expiração do token
        },
    },

    /*
    |--------------------------------------------------------------------------
    | Api
    |--------------------------------------------------------------------------
    |
    | The Api scheme makes use of API personal tokens to authenticate a user.
    |
    */
    api: {
        serializer: 'lucid',
        model: model_patch,
        scheme: 'api',
        uid: user_id,
        password: user_password
    }
}
