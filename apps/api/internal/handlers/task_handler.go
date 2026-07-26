package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"test/apps/api/internal/models"
)

// TaskHandler handles task CRUD endpoints.
type TaskHandler struct {
	DB *gorm.DB
}

// NewTaskHandler creates a new TaskHandler.
func NewTaskHandler(db *gorm.DB) *TaskHandler {
	return &TaskHandler{DB: db}
}

// -------------------------------------------------------------------
// List  GET /api/tasks
// Returns the authenticated user's tasks, paginated + filterable.
// -------------------------------------------------------------------
func (h *TaskHandler) List(c *gin.Context) {
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": gin.H{"code": "UNAUTHORIZED", "message": "Not authenticated"}})
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "50"))
	completed := c.Query("completed") // "true" | "false" | ""
	priority := c.Query("priority")   // "low" | "medium" | "high" | ""
	sortBy := c.DefaultQuery("sort_by", "created_at")
	sortOrder := c.DefaultQuery("sort_order", "desc")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 200 {
		pageSize = 50
	}
	allowed := map[string]bool{"created_at": true, "updated_at": true, "title": true, "due_date": true, "priority": true}
	if !allowed[sortBy] {
		sortBy = "created_at"
	}
	if sortOrder != "asc" && sortOrder != "desc" {
		sortOrder = "desc"
	}

	query := h.DB.Model(&models.Task{}).Where("user_id = ?", userID)
	if completed == "true" {
		query = query.Where("completed = ?", true)
	} else if completed == "false" {
		query = query.Where("completed = ?", false)
	}
	if priority != "" {
		query = query.Where("priority = ?", priority)
	}

	var total int64
	query.Count(&total)

	var tasks []models.Task
	offset := (page - 1) * pageSize
	if err := query.Order(sortBy + " " + sortOrder).Offset(offset).Limit(pageSize).Find(&tasks).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to fetch tasks"}})
		return
	}

	pages := int(total) / pageSize
	if int(total)%pageSize != 0 {
		pages++
	}

	c.JSON(http.StatusOK, gin.H{
		"data": tasks,
		"meta": gin.H{
			"total":     total,
			"page":      page,
			"page_size": pageSize,
			"pages":     pages,
		},
	})
}

// -------------------------------------------------------------------
// GetByID  GET /api/tasks/:id
// -------------------------------------------------------------------
func (h *TaskHandler) GetByID(c *gin.Context) {
	userID := c.GetString("user_id")
	var task models.Task
	if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), userID).First(&task).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": gin.H{"code": "NOT_FOUND", "message": "Task not found"}})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": task})
}

// -------------------------------------------------------------------
// Create  POST /api/tasks
// -------------------------------------------------------------------
func (h *TaskHandler) Create(c *gin.Context) {
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": gin.H{"code": "UNAUTHORIZED", "message": "Not authenticated"}})
		return
	}

	var input struct {
		Title       string  `json:"title" binding:"required"`
		Description string  `json:"description"`
		Priority    string  `json:"priority"`
		DueDate     *string `json:"due_date"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{"code": "VALIDATION_ERROR", "message": err.Error()}})
		return
	}

	priority := input.Priority
	if priority == "" {
		priority = "medium"
	}

	task := models.Task{
		Title:       input.Title,
		Description: input.Description,
		Priority:    priority,
		UserID:      userID,
	}

	if err := h.DB.Create(&task).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to create task"}})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": task})
}

// -------------------------------------------------------------------
// Update  PUT /api/tasks/:id
// -------------------------------------------------------------------
func (h *TaskHandler) Update(c *gin.Context) {
	userID := c.GetString("user_id")

	var task models.Task
	if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), userID).First(&task).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": gin.H{"code": "NOT_FOUND", "message": "Task not found"}})
		return
	}

	var input struct {
		Title       *string `json:"title"`
		Description *string `json:"description"`
		Priority    *string `json:"priority"`
		Completed   *bool   `json:"completed"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{"code": "VALIDATION_ERROR", "message": err.Error()}})
		return
	}

	updates := map[string]interface{}{}
	if input.Title != nil {
		updates["title"] = *input.Title
	}
	if input.Description != nil {
		updates["description"] = *input.Description
	}
	if input.Priority != nil {
		updates["priority"] = *input.Priority
	}
	if input.Completed != nil {
		updates["completed"] = *input.Completed
	}

	if err := h.DB.Model(&task).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to update task"}})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": task})
}

// -------------------------------------------------------------------
// ToggleComplete  PATCH /api/tasks/:id/complete
// Flips completed status — convenient for checkbox UIs.
// -------------------------------------------------------------------
func (h *TaskHandler) ToggleComplete(c *gin.Context) {
	userID := c.GetString("user_id")

	var task models.Task
	if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), userID).First(&task).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": gin.H{"code": "NOT_FOUND", "message": "Task not found"}})
		return
	}

	if err := h.DB.Model(&task).Update("completed", !task.Completed).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to update task"}})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": task})
}

// -------------------------------------------------------------------
// Delete  DELETE /api/tasks/:id  (soft-delete via GORM)
// -------------------------------------------------------------------
func (h *TaskHandler) Delete(c *gin.Context) {
	userID := c.GetString("user_id")

	var task models.Task
	if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), userID).First(&task).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": gin.H{"code": "NOT_FOUND", "message": "Task not found"}})
		return
	}

	if err := h.DB.Delete(&task).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to delete task"}})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Task deleted"})
}
