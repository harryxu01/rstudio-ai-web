# 部署步骤说明

## 步骤1: 添加SSH密钥到GitHub账户

1. 登录GitHub
2. 进入 Settings > SSH and GPG keys
3. 点击 "New SSH key"
4. 标题：rstudio-web-deploy
5. Key：粘贴以下内容
```
ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAACAQDYJuEF2aRJ0+KJuRYoQZ0jKvczZ+f7BUh8VmeA+xEyJFKvinQw9oPaEla++DuUjJVmaWYGMiwQ4NyFe2w23EODTNeBCqsuUU8eYggcOkJ6uISCGlbIyhKlgeqyVhqAAwYJR6JKebC5y9p46Dh/Z/y/ds1l8yee1XsP88Qr1krFNOXbG9y0418BsF7JjInqtjKliQYUZk8/cvImCmebdQkB0Dk4hebHsqsAwYjdL7sQkq3z2E9L0JYnFy6C8aV5YDUt0UstIjqGH74HOe6K7ieCIsaSZCNTWd+iuulO2mW9swhnd6qUif/HVoK3/P0KJIOnTDyDW0R1x9ryA0KLIa5a+A5O3RAxeRnJ9aTJxaStIeR8J5slThC49DNhstY6ZimaXGV19RqejfG7JWbZO7Ai9RspMDu7yrmQ4wLKFPM2dJUSuanyOcoRGhiki8wkLxysLHkbFYc0xf34UVs6x5rTcq2zX6sAMH+VEY04EDaAO3Jp1AU6NVVLYB6hR0+C9CMfq+zFV9NaQmocukSgr/63ccZK5V+RWIhsWz5NC+oYsLTJb6XXVs212Unza2fAPambDRthPH3Ixbjkqe2tgmt146IGpBZNeWHNqe7T5Po66ffYj6pmEMGEZ2tVw7K+/ngoFyMgRnlqp8gtPTGjIKJGDCZ3UgW/koH1zcQ76USjKw== 787650496@qq.com
```

## 步骤2: 检查GitHub Pages设置

1. 访问 https://github.com/harryxu01/rstudio-ai-web
2. 点击 "Settings" 选项卡
3. 向下滚动到 "Pages" 部分
4. 确保 "Source" 设置为 "GitHub Actions"

## 步骤3: 确保工作流文件存在

我们的部署工作流文件(.github/workflows/deploy.yml)应该包含以下内容：

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ master ]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: true

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
    - name: Checkout code
      uses: actions/checkout@v3

    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: 'rstudio-web/package-lock.json'

    - name: Install dependencies
      run: |
        cd rstudio-web
        npm ci

    - name: Build website
      run: |
        cd rstudio-web
        npm run build

    - name: Setup Pages
      uses: actions/configure-pages@v3

    - name: Upload artifact
      uses: actions/upload-pages-artifact@v2
      with:
        path: './rstudio-web/dist'
        # Make the dist folder the root of the GitHub Pages site
        destination_dir: '.'

    - name: Deploy to GitHub Pages
      id: deployment
      uses: actions/deploy-pages@v2
```

## 步骤4: 验证部署

1. 推送更改后，访问 https://github.com/harryxu01/rstudio-ai-web/actions 查看工作流运行状态
2. 等待工作流成功完成
3. 访问 https://harryxu01.github.io/rstudio-ai-web 查看网站

## 故障排除

如果网站仍无法访问：

1. 检查Actions工作流是否成功运行
2. 确认rstudio-web目录中的构建产物是否正确
3. 确保GitHub Pages设置正确