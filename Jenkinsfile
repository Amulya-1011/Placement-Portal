
pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'
    }

    environment {
        BACKEND_DIR = 'backend'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                echo 'Source code downloaded successfully.'
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('backend') {
                    bat 'npm ci'
                }
            }
        }

        stage('Security Audit') {
            steps {
                dir('backend') {
                    bat 'npm audit --audit-level=high'
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                bat 'docker build -t placement-portal-backend:%BUILD_NUMBER% ./backend'
            }
        }
    }

    post {
        success {
            echo 'CI/CD pipeline completed successfully!'
        }
        failure {
            echo 'Pipeline failed. Check the stage logs.'
        }
    }
}
