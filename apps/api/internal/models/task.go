package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Task represents a user task in the system.
type Task struct {
	ID          string         `gorm:"primarykey;size:36" json:"id"`
	Title       string         `gorm:"size:255;not null" json:"title" binding:"required"`
	Description string         `gorm:"type:text" json:"description"`
	Completed   bool           `gorm:"default:false" json:"completed"`
	Priority    string         `gorm:"size:20;default:'medium'" json:"priority"` // low | medium | high
	DueDate     *time.Time     `json:"due_date"`
	UserID      string         `gorm:"size:36;index;not null" json:"user_id"`
	Version     int            `gorm:"not null;default:1" json:"version"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// BeforeCreate auto-generates a UUID before inserting.
func (t *Task) BeforeCreate(tx *gorm.DB) error {
	if t.ID == "" {
		t.ID = uuid.New().String()
	}
	return nil
}

// BeforeUpdate increments Version so offline desktop clients can detect
// server-side changes during the sync pull phase.
func (t *Task) BeforeUpdate(tx *gorm.DB) error {
	tx.Statement.SetColumn("version", gorm.Expr("version + 1"))
	return nil
}
