<script setup lang="ts">
const props = defineProps<{
  open: boolean
  prompt: string
  loading: boolean
  errorMessage: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:prompt': [value: string]
  submit: []
}>()

function closeDialog() {
  if (props.loading) {
    return
  }

  emit('update:open', false)
}

function updatePrompt(event: Event) {
  const target = event.target as HTMLTextAreaElement
  emit('update:prompt', target.value)
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="ai-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-build-title"
    >
      <div class="ai-dialog__backdrop" @click="closeDialog"></div>

      <div class="ai-dialog__panel">
        <div class="ai-dialog__header">
          <div>
            <p class="ai-dialog__eyebrow">AI Site Builder</p>
            <h2 id="ai-build-title">输入建站需求</h2>
          </div>
          <button
            class="ai-dialog__close"
            type="button"
            :disabled="loading"
            @click="closeDialog"
          >
            关闭
          </button>
        </div>

        <form class="ai-dialog__form" @submit.prevent="emit('submit')">
          <label class="ai-dialog__label" for="ai-site-prompt">
            告诉 AI 你要做什么站点
          </label>
          <textarea
            id="ai-site-prompt"
            class="ai-dialog__textarea"
            :value="prompt"
            :disabled="loading"
            placeholder="例如：做一个蓝色科技风企业官网，包含首屏、功能介绍、案例展示、客户评价、价格方案、常见问题和联系方式。"
            rows="8"
            @input="updatePrompt"
          ></textarea>

          <p class="ai-dialog__hint">
            现在 AI 会先从区块库里选择合适的模块，再用这些模块去组装页面。你写得越具体，选块就越准确。
          </p>

          <p v-if="errorMessage" class="ai-dialog__error">
            {{ errorMessage }}
          </p>

          <div class="ai-dialog__actions">
            <button
              class="ai-dialog__button ai-dialog__button--secondary"
              type="button"
              :disabled="loading"
              @click="closeDialog"
            >
              取消
            </button>
            <button
              class="ai-dialog__button ai-dialog__button--primary"
              type="submit"
              :disabled="loading"
            >
              {{ loading ? '生成中...' : '开始生成' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.ai-dialog {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 20px;
}

.ai-dialog__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(2, 6, 23, 0.68);
}

.ai-dialog__panel {
  position: relative;
  width: min(720px, calc(100vw - 24px));
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: #101a2d;
  box-shadow: 0 28px 60px rgba(2, 6, 23, 0.48);
}

.ai-dialog__header,
.ai-dialog__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ai-dialog__header {
  padding: 20px 20px 0;
}

.ai-dialog__eyebrow {
  margin: 0 0 8px;
  color: #2563eb;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.ai-dialog__header h2 {
  margin: 0;
  color: #f8fafc;
  font-size: clamp(28px, 4vw, 40px);
  line-height: 1;
}

.ai-dialog__close,
.ai-dialog__button {
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid rgba(51, 65, 85, 0.12);
  cursor: pointer;
  font-size: 14px;
  font-weight: 700;
}

.ai-dialog__close {
  background: #162338;
  color: #cbd5e1;
}

.ai-dialog__form {
  padding: 20px;
}

.ai-dialog__label {
  display: block;
  margin-bottom: 10px;
  color: #cbd5e1;
  font-size: 14px;
  font-weight: 700;
}

.ai-dialog__textarea {
  width: 100%;
  min-height: 180px;
  padding: 14px 16px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: #0f172a;
  color: #e2e8f0;
  resize: vertical;
  box-sizing: border-box;
}

.ai-dialog__textarea:focus-visible,
.ai-dialog__close:focus-visible,
.ai-dialog__button:focus-visible {
  outline: 2px solid rgba(37, 99, 235, 0.8);
  outline-offset: 2px;
}

.ai-dialog__hint,
.ai-dialog__error {
  margin: 12px 0 0;
  line-height: 1.6;
}

.ai-dialog__hint {
  color: #94a3b8;
}

.ai-dialog__error {
  color: #b91c1c;
}

.ai-dialog__actions {
  margin-top: 18px;
  justify-content: flex-end;
}

.ai-dialog__button--secondary {
  background: #162338;
  color: #cbd5e1;
}

.ai-dialog__button--primary {
  background: #2563eb;
  border-color: transparent;
  color: #eff6ff;
}

.ai-dialog__close:disabled,
.ai-dialog__button:disabled,
.ai-dialog__textarea:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

@media (max-width: 720px) {
  .ai-dialog__header,
  .ai-dialog__actions {
    flex-direction: column;
    align-items: stretch;
  }

  .ai-dialog__actions > * {
    width: 100%;
  }
}
</style>
