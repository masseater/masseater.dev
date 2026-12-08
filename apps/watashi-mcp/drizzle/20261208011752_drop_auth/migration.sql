DROP INDEX IF EXISTS `account_userId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthAccessToken_clientId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthAccessToken_sessionId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthAccessToken_userId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthAccessToken_authorizationCodeId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthAccessToken_refreshId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthClient_userId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthClientResource_clientId_resourceId_uidx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthClientResource_clientId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthClientResource_resourceId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthConsent_clientId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthConsent_userId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthRefreshToken_clientId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthRefreshToken_sessionId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthRefreshToken_userId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `oauthRefreshToken_authorizationCodeId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `passkey_userId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `passkey_credentialID_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `session_userId_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `verification_identifier_idx`;--> statement-breakpoint
DROP TABLE `oauth_access_token`;--> statement-breakpoint
DROP TABLE `oauth_refresh_token`;--> statement-breakpoint
DROP TABLE `oauth_consent`;--> statement-breakpoint
DROP TABLE `oauth_client_resource`;--> statement-breakpoint
DROP TABLE `oauth_resource`;--> statement-breakpoint
DROP TABLE `oauth_client`;--> statement-breakpoint
DROP TABLE `passkey`;--> statement-breakpoint
DROP TABLE `session`;--> statement-breakpoint
DROP TABLE `account`;--> statement-breakpoint
DROP TABLE `verification`;--> statement-breakpoint
DROP TABLE `jwks`;--> statement-breakpoint
DROP TABLE `oauth_client_assertion`;--> statement-breakpoint
DROP TABLE `user`;--> statement-breakpoint
DROP INDEX IF EXISTS `api_token_hash_idx`;--> statement-breakpoint
DROP TABLE `api_token`;