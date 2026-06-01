# Proyecto EPP - Detección de Equipo de Protección Personal

Sistema de detección de EPP (casco, chaleco, etc.) en tiempo real usando YOLOv8 y Angular.

## Estructura

```
proyecto_epp/
├── backend/               API FastAPI + YOLOv8
│   ├── main.py            Servidor FastAPI
│   ├── best.pt            Pesos del modelo entrenado
│   ├── requirements.txt   Dependencias Python
│   ├── routes/            Endpoints de la API
│   ├── services/          Lógica de detección YOLO
│   └── models/            Modelos Pydantic
│
├── frontend/              Aplicación Angular
│   ├── src/               Código fuente
│   ├── package.json       Dependencias Node
│   └── angular.json       Configuración Angular
│
└── README.md
```

## Requisitos

- **Python 3.10+**
- **Node.js 22+**
- **npm 11+**

## Arranque

### Backend

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm start
```

La app se abre en `http://localhost:4200`.
