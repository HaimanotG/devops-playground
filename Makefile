.PHONY: init up down logs ps

init:
	@test -f .env || cp .env.example .env

up:
	docker compose up -d --build

down:
	docker compose down -v

logs:
	docker compose logs -f api worker

ps:
	docker compose ps
