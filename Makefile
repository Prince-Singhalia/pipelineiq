.PHONY: up down dev build logs ps clean seed

up:
	docker compose up -d

dev:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml up

build:
	docker compose build

down:
	docker compose down

logs:
	docker compose logs -f $(s)

ps:
	docker compose ps

clean:
	docker compose down -v --remove-orphans

shell:
	docker exec -it pipelineiq_$(s) sh

urls:
	@echo ""
	@echo "  PipelineIQ App    -> http://localhost"
	@echo "  API               -> http://localhost/api"
	@echo "  GitHub Webhook    -> http://localhost/webhooks/github/:token"
	@echo "  Public Report     -> http://localhost/public/report/:slug"
	@echo ""
