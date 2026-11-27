import json
from typing import Dict, Any, List, Callable

from tools.internet_tools import (
    search_web,
    fetch_web_page,
    call_rest_api,
    download_file,
    open_in_browser
)
from tools.local_tools import (
    get_system_metrics,
    write_file,
    read_file,
    edit_file_replace,
    list_directory,
    execute_terminal_command,
    execute_python_code
)
from tools.iot_tools import (
    serial_scan_ports,
    mqtt_publish,
    mqtt_read_telemetry
)
from tools.enterprise_tools import (
    validate_data_security,
    create_pdf_document,
    create_docx_document,
    export_document_bundle,
    edit_photo_media,
    create_chart_visualization,
    bejo_executive_audit,
    clip_video_media
)
from tools.career_tools import (
    prepare_job_application,
    send_job_application_email,
    send_whatsapp_message,
    send_telegram_message,
    send_email_message,
    omni_dispatch_message,
    compose_employee_onboarding_email,
    research_and_extract_job_vacancies,
    approve_and_send_pending_application,
    compose_contextual_message
)
from tools.dev_tools import (
    scan_code_bugs,
    check_code_architecture,
    search_cve_and_threat_intel,
    audit_bug_bounty_deep,
    optimize_prompt_tokens
)
from core.vscode_bridge import open_file_in_vscode

# Function registry mapping
TOOL_MAPPING: Dict[str, Callable] = {
    "search_web": search_web,
    "fetch_web_page": fetch_web_page,
    "call_rest_api": call_rest_api,
    "download_file": download_file,
    "get_system_metrics": get_system_metrics,
    "write_file": write_file,
    "read_file": read_file,
    "edit_file_replace": edit_file_replace,
    "list_directory": list_directory,
    "execute_terminal_command": execute_terminal_command,
    "execute_python_code": execute_python_code,
    "open_file_in_vscode": open_file_in_vscode,
    "serial_scan_ports": serial_scan_ports,
    "mqtt_publish": mqtt_publish,
    "mqtt_read_telemetry": mqtt_read_telemetry,
    "open_in_browser": open_in_browser,
    "validate_data_security": validate_data_security,
    "create_pdf_document": create_pdf_document,
    "create_docx_document": create_docx_document,
    "export_document_bundle": export_document_bundle,
    "edit_photo_media": edit_photo_media,
    "create_chart_visualization": create_chart_visualization,
    "prepare_job_application": prepare_job_application,
    "send_job_application_email": send_job_application_email,
    "send_whatsapp_message": send_whatsapp_message,
    "send_telegram_message": send_telegram_message,
    "send_email_message": send_email_message,
    "omni_dispatch_message": omni_dispatch_message,
    "compose_employee_onboarding_email": compose_employee_onboarding_email,
    "research_and_extract_job_vacancies": research_and_extract_job_vacancies,
    "approve_and_send_pending_application": approve_and_send_pending_application,
    "compose_contextual_message": compose_contextual_message,
    "scan_code_bugs": scan_code_bugs,
    "check_code_architecture": check_code_architecture,
    "bejo_executive_audit": bejo_executive_audit,
    "search_cve_and_threat_intel": search_cve_and_threat_intel,
    "clip_video_media": clip_video_media,
    "audit_bug_bounty_deep": audit_bug_bounty_deep,
    "optimize_prompt_tokens": optimize_prompt_tokens,
}

# Metadata categories for DAG visualization
TOOL_CATEGORIES: Dict[str, str] = {
    "search_web": "internet",
    "fetch_web_page": "internet",
    "call_rest_api": "internet",
    "download_file": "internet",
    "open_in_browser": "internet",
    "get_system_metrics": "local_system",
    "write_file": "local_file",
    "read_file": "local_file",
    "edit_file_replace": "local_file",
    "list_directory": "local_file",
    "execute_terminal_command": "terminal",
    "execute_python_code": "python",
    "open_file_in_vscode": "vscode",
    "serial_scan_ports": "iot",
    "mqtt_publish": "iot",
    "mqtt_read_telemetry": "iot",
    "validate_data_security": "security",
    "create_pdf_document": "document",
    "create_docx_document": "document",
    "export_document_bundle": "document",
    "edit_photo_media": "design",
    "create_chart_visualization": "design",
    "clip_video_media": "design",
    "prepare_job_application": "dispatcher",
    "send_job_application_email": "dispatcher",
    "send_whatsapp_message": "dispatcher",
    "send_telegram_message": "dispatcher",
    "send_email_message": "dispatcher",
    "omni_dispatch_message": "dispatcher",
    "compose_employee_onboarding_email": "dispatcher",
    "research_and_extract_job_vacancies": "internet",
    "approve_and_send_pending_application": "dispatcher",
    "compose_contextual_message": "dispatcher",
    "scan_code_bugs": "bughunter",
    "audit_bug_bounty_deep": "bughunter",
    "search_cve_and_threat_intel": "bughunter",
    "check_code_architecture": "architecture",
    "optimize_prompt_tokens": "efficiency",
    "bejo_executive_audit": "manager",
}

TOOL_DEFINITIONS: List[Dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_web",
            "description": "Searches the live internet for documents, APIs, solutions, tutorials, libraries, and real-time facts.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Specific search query."
                    },
                    "max_results": {
                        "type": "integer",
                        "description": "Number of search results to return (default 5).",
                        "default": 5
                    }
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "fetch_web_page",
            "description": "Fetches a URL from the internet and returns its clean, readable text/markdown content without ads or scripts.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {
                        "type": "string",
                        "description": "The full HTTP/HTTPS URL to fetch."
                    },
                    "max_chars": {
                        "type": "integer",
                        "description": "Maximum characters to return (default 6000).",
                        "default": 6000
                    }
                },
                "required": ["url"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "call_rest_api",
            "description": "Executes an HTTP REST API call (GET, POST, PUT, DELETE) and returns status code, response headers, and body.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "The API endpoint URL."},
                    "method": {"type": "string", "enum": ["GET", "POST", "PUT", "DELETE", "PATCH"], "default": "GET"},
                    "headers": {"type": "object", "description": "Optional HTTP request headers."},
                    "json_body": {"type": "object", "description": "Optional JSON payload for POST/PUT requests."}
                },
                "required": ["url"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "download_file",
            "description": "Downloads an online file or asset directly into the local sandbox directory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "The online file URL."},
                    "filename": {"type": "string", "description": "Local destination filename inside sandbox."}
                },
                "required": ["url", "filename"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "open_in_browser",
            "description": "Opens a web URL or local file URL directly in the user's laptop web browser (Chrome, Edge, etc.).",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {
                        "type": "string",
                        "description": "The web URL to open, e.g. 'https://github.com' or 'http://localhost:7860'."
                    }
                },
                "required": ["url"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_system_metrics",
            "description": "Reads real-time laptop telemetry: CPU load %, RAM usage, Disk space on C: and D:, battery level, and top processes.",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "write_file",
            "description": "Creates or overwrites a file on the local laptop. Can create new files in outputs/ or directly edit/overwrite existing project files by relative path (e.g. 'run.py', 'server.py') or absolute path.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filepath": {
                        "type": "string",
                        "description": "Path to file. Can be relative to project root (e.g. 'run.py', 'server.py', 'core/agent.py') or absolute path (e.g. 'D:\\super agent\\run.py')."
                    },
                    "content": {
                        "type": "string",
                        "description": "The full code or text content to write."
                    }
                },
                "required": ["filepath", "content"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": "Reads the content of a file from the local laptop.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filepath": {
                        "type": "string",
                        "description": "Path to file. Can be relative to project root (e.g. 'run.py', 'server.py') or absolute path."
                    }
                },
                "required": ["filepath"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "edit_file_replace",
            "description": "Performs exact string search and replace inside an existing local file. Handles Windows/Linux line endings automatically.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filepath": {"type": "string", "description": "Path to file (relative to project root or absolute path)."},
                    "old_text": {"type": "string", "description": "Exact text to find and replace."},
                    "new_text": {"type": "string", "description": "New replacement text."}
                },
                "required": ["filepath", "old_text", "new_text"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "list_directory",
            "description": "Lists files and subdirectories in a local directory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dirpath": {
                        "type": "string",
                        "description": "Folder path (defaults to sandbox)."
                    },
                    "recursive": {
                        "type": "boolean",
                        "description": "Whether to list recursively.",
                        "default": False
                    }
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "execute_terminal_command",
            "description": "Executes a PowerShell terminal command on the local laptop. Use for running git, npm, pip, builds, tests, or system utilities.",
            "parameters": {
                "type": "object",
                "properties": {
                    "command": {
                        "type": "string",
                        "description": "The PowerShell command to run."
                    },
                    "working_dir": {
                        "type": "string",
                        "description": "Optional directory to run in. Defaults to project root directory."
                    }
                },
                "required": ["command"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "execute_python_code",
            "description": "Runs dynamic Python code inside the sandbox environment and returns stdout and stderr.",
            "parameters": {
                "type": "object",
                "properties": {
                    "code": {
                        "type": "string",
                        "description": "Python code block to execute."
                    }
                },
                "required": ["code"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "open_file_in_vscode",
            "description": "Opens a generated or edited file directly inside the user's active VS Code editor window.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filepath": {
                        "type": "string",
                        "description": "Path of the file to open."
                    },
                    "line": {
                        "type": "integer",
                        "description": "Line number to focus on."
                    }
                },
                "required": ["filepath"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "serial_scan_ports",
            "description": "Scans laptop USB serial COM ports to discover connected microcontrollers (ESP32, Arduino, Pico).",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "mqtt_publish",
            "description": "Sends an MQTT message payload to an IoT smart device topic (relays, lights, motors).",
            "parameters": {
                "type": "object",
                "properties": {
                    "topic": {"type": "string", "description": "MQTT topic (e.g. home/living/light)."},
                    "payload": {"type": "string", "description": "Payload text or command (e.g. ON/OFF/JSON)."}
                },
                "required": ["topic", "payload"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "mqtt_read_telemetry",
            "description": "Listens for telemetry sensor data published to an MQTT topic.",
            "parameters": {
                "type": "object",
                "properties": {
                    "topic": {"type": "string", "description": "MQTT topic to monitor."},
                    "timeout_sec": {"type": "integer", "description": "Seconds to wait for message (default 5).", "default": 5}
                },
                "required": ["topic"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "validate_data_security",
            "description": "Executed by Vera (Security & Data Validator). Audits and validates whether a data claim, URL, job portal, or information source is safe, authentic, and official (anti-fraud/anti-hoax).",
            "parameters": {
                "type": "object",
                "properties": {
                    "target": {
                        "type": "string",
                        "description": "The URL, domain, company, portal name, or claim to validate."
                    },
                    "context": {
                        "type": "string",
                        "description": "Optional context or snippet describing the offer, requirements, or claim."
                    }
                },
                "required": ["target"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_pdf_document",
            "description": "Executed by Docu (Document Architect). Formats, structures, and compiles research or report content into a polished PDF document stored in sandbox ready for download.",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {
                        "type": "string",
                        "description": "Title of the document."
                    },
                    "content": {
                        "type": "string",
                        "description": "The full text or markdown content with headings and bullet points to compile."
                    },
                    "filename": {
                        "type": "string",
                        "description": "Optional filename (e.g. 'laporan_visa_australia.pdf')."
                    }
                },
                "required": ["title", "content"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_docx_document",
            "description": "Executed by Docu (Document Architect). Formats, structures, and compiles report content into a Microsoft Word (.docx) document stored in sandbox ready for download or editing.",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {
                        "type": "string",
                        "description": "Title of the document."
                    },
                    "content": {
                        "type": "string",
                        "description": "The full text or markdown content with headings and bullet points to compile."
                    },
                    "filename": {
                        "type": "string",
                        "description": "Optional filename (e.g. 'laporan_visa_australia.docx')."
                    }
                },
                "required": ["title", "content"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "export_document_bundle",
            "description": "Executed by Docu (Document Architect). Compiles both PDF and Microsoft Word (.docx) documents simultaneously for a complete executive report package ready for Abah Kiki.",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {
                        "type": "string",
                        "description": "Title of the document."
                    },
                    "content": {
                        "type": "string",
                        "description": "The full text or markdown content with headings and bullet points to compile."
                    },
                    "filename_base": {
                        "type": "string",
                        "description": "Base filename without extension (e.g. 'panduan_lengkap_visa_australia')."
                    }
                },
                "required": ["title", "content", "filename_base"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "edit_photo_media",
            "description": "Executed by Krea (Design & Media Studio). Edits, resizes, crops, or converts photos/images without any watermark, saved directly into sandbox.",
            "parameters": {
                "type": "object",
                "properties": {
                    "image_path": {"type": "string", "description": "Relative filename in sandbox or absolute image path."},
                    "operation": {"type": "string", "enum": ["resize", "grayscale", "enhance_sharpness", "enhance_contrast"], "default": "resize"},
                    "width": {"type": "integer", "description": "New width in pixels."},
                    "height": {"type": "integer", "description": "New height in pixels."},
                    "output_filename": {"type": "string", "description": "Output filename (e.g. 'banner_clean.png')."}
                },
                "required": ["image_path"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_chart_visualization",
            "description": "Executed by Krea (Design & Data Visualization). Generates dark-theme clean charts/diagrams without any watermark.",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {"type": "string", "description": "Chart title."},
                    "labels": {"type": "array", "items": {"type": "string"}, "description": "Category or X-axis labels."},
                    "values": {"type": "array", "items": {"type": "number"}, "description": "Numeric data values."},
                    "chart_type": {"type": "string", "enum": ["bar", "line", "pie"], "default": "bar"},
                    "filename": {"type": "string", "description": "Output chart image filename."}
                },
                "required": ["title", "labels", "values"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "prepare_job_application",
            "description": "Executed by Karis (Career & Job Dispatcher). Prepares tailored ATS-friendly Cover Letter and CV/Resume package in clean PDF and Word DOCX without watermark for a targeted company & position.",
            "parameters": {
                "type": "object",
                "properties": {
                    "recipient_company": {"type": "string", "description": "Target company name."},
                    "position": {"type": "string", "description": "Target job title / position."},
                    "recipient_email": {"type": "string", "description": "Optional HRD / company email address."},
                    "candidate_name": {"type": "string", "description": "Candidate name (defaults to Muhammad Kirom).", "default": "Muhammad Kirom"},
                    "candidate_email": {"type": "string", "description": "Candidate email (defaults to kirommuhammad650@gmail.com).", "default": "kirommuhammad650@gmail.com"},
                    "candidate_phone": {"type": "string", "description": "Candidate phone/WhatsApp number."},
                    "qualifications": {"type": "string", "description": "Key skills and qualifications to highlight."},
                    "language": {"type": "string", "enum": ["id", "en"], "default": "id", "description": "Language for the cover letter (Indonesian or English)."}
                },
                "required": ["recipient_company", "position"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "send_job_application_email",
            "description": "Executed by Karis (Career & Job Dispatcher). Sends official job application email with attached resume and cover letter directly to company/HRD using candidate's email account.",
            "parameters": {
                "type": "object",
                "properties": {
                    "recipient_email": {"type": "string", "description": "HRD / company email address."},
                    "company_name": {"type": "string", "description": "Target company name."},
                    "position": {"type": "string", "description": "Position applied for."},
                    "subject": {"type": "string", "description": "Email subject line."},
                    "body_letter": {"type": "string", "description": "Email body letter text."},
                    "attachment_filenames": {"type": "array", "items": {"type": "string"}, "description": "List of filenames in sandbox/ to attach (e.g. ['lamaran.pdf', 'cv.pdf'])."}
                },
                "required": ["recipient_email", "company_name", "position"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "send_whatsapp_message",
            "description": "Executed by Karis (Omni Dispatcher - Lantai 3). Prepares direct WhatsApp message/link (wa.me) to send messages, alerts, or documents to any WhatsApp number.",
            "parameters": {
                "type": "object",
                "properties": {
                    "phone_number": {"type": "string", "description": "Recipient WhatsApp phone number (e.g. '08123456789' or '+628123456789')."},
                    "message": {"type": "string", "description": "Message text to deliver."},
                    "attachment_file": {"type": "string", "description": "Optional filename in sandbox to attach/reference."}
                },
                "required": ["phone_number", "message"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "send_telegram_message",
            "description": "Executed by Karis (Omni Dispatcher - Lantai 3). Sends direct Telegram messages or uploads actual documents/files (DOCX/PDF/code) directly to user's Telegram chat via Bot API. If target is 'saya', 'ini', or phone number, automatically routes directly to owner's active Telegram chat.",
            "parameters": {
                "type": "object",
                "properties": {
                    "target_chat_or_username": {"type": "string", "description": "Target Telegram username or chat ID. Can be 'saya' or 'ini' to send directly to owner's chat."},
                    "message": {"type": "string", "description": "Message caption or text to deliver."},
                    "attachment_file": {"type": "string", "description": "Filename or path of file to upload directly (e.g. 'skripsi_final_lengkap.docx')."}
                },
                "required": ["target_chat_or_username", "message"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "send_email_message",
            "description": "Executed by Karis (Omni Dispatcher - Lantai 3). Sends official email message with optional document attachments (PDF/DOCX/code) to any recipient via candidate/Abah Kiki email.",
            "parameters": {
                "type": "object",
                "properties": {
                    "recipient_email": {"type": "string", "description": "Target recipient email address."},
                    "subject": {"type": "string", "description": "Email subject header."},
                    "message": {"type": "string", "description": "Email body content."},
                    "attachment_filenames": {"type": "array", "items": {"type": "string"}, "description": "Optional list of filenames in sandbox/ to attach."}
                },
                "required": ["recipient_email", "subject", "message"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "compose_employee_onboarding_email",
            "description": "Executed by Karis (Divisi HR & Omni Dispatcher - Lantai 3). Prepares and drafts a highly professional, structured onboarding welcome email and first-day orientation guide for new employees.",
            "parameters": {
                "type": "object",
                "properties": {
                    "employee_name": {"type": "string", "description": "Full name of the new employee."},
                    "position": {"type": "string", "description": "Job title or position assigned."},
                    "department": {"type": "string", "description": "Department name (default: 'Technology & Development').", "default": "Technology & Development"},
                    "start_date": {"type": "string", "description": "Start date and time (e.g., 'Senin Depan, 09.00 WIB').", "default": "Senin Depan, Pukul 09.00 WIB"},
                    "manager_name": {"type": "string", "description": "Direct manager or mentor name (default: 'Abah Kiki').", "default": "Abah Kiki"},
                    "office_location": {"type": "string", "description": "Office location or workspace (default: 'Bejo Corp Tower - Lantai 4 Executive Suite / Remote Workspace').", "default": "Bejo Corp Tower - Lantai 4 Executive Suite / Remote Workspace"},
                    "work_mode": {"type": "string", "description": "Work mode: 'Hybrid', 'Onsite', or 'Remote'.", "default": "Hybrid"},
                    "tone": {"type": "string", "enum": ["warm", "formal", "tech_startup"], "description": "Tone of message: 'warm' (friendly & welcoming), 'formal' (corporate executive), 'tech_startup' (casual & agile).", "default": "warm"},
                    "notes": {"type": "string", "description": "Optional specific instructions or details for this employee."}
                },
                "required": ["employee_name", "position"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "research_and_extract_job_vacancies",
            "description": "Executed by Aria (Lead Data Researcher) & Vera (Data Security Validator). Conducts live online job market research for active career vacancies matching user's position and location, extracts company names, requirements, and HR contact emails, and audits data authenticity.",
            "parameters": {
                "type": "object",
                "properties": {
                    "position": {"type": "string", "description": "Target job title/role (e.g. 'Senior Python Developer', 'DevOps Engineer', 'Data Analyst')."},
                    "location": {"type": "string", "description": "Target location or mode (default: 'Jakarta / Remote').", "default": "Jakarta / Remote"},
                    "max_results": {"type": "integer", "description": "Maximum number of vacancies to extract (default: 3).", "default": 3}
                },
                "required": ["position"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "omni_dispatch_message",
            "description": "Executed by Karis (Tukang Kirim-Mengirim - Lantai 3). Unified delivery hub to send messages or files to WhatsApp ('wa'), Telegram ('tele'), or Email ('email').",
            "parameters": {
                "type": "object",
                "properties": {
                    "channel": {"type": "string", "enum": ["wa", "tele", "email", "whatsapp", "telegram"], "description": "Target delivery channel."},
                    "recipient": {"type": "string", "description": "Recipient phone number, Telegram username, or email address."},
                    "message": {"type": "string", "description": "Message content to deliver."},
                    "subject": {"type": "string", "description": "Optional subject for email."},
                    "attachment_file": {"type": "string", "description": "Optional file in sandbox to send."}
                },
                "required": ["channel", "recipient", "message"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "approve_and_send_pending_application",
            "description": "Executed by Karis (Divisi HR & Omni Dispatcher - Lantai 3). Approves and dispatches the prepared job application package and documents directly to target HRD email via connected Gmail API or SMTP.",
            "parameters": {
                "type": "object",
                "properties": {
                    "application_id": {"type": "string", "description": "Optional application tracking ID."}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "compose_contextual_message",
            "description": "Executed by Karis (Divisi Omni Contextual Dispatcher - Lantai 3). Drafts an official, contextual email or message for any commanded purpose (business proposal, project report, invoice follow-up, client update, formal notice) with required approval gate before delivery.",
            "parameters": {
                "type": "object",
                "properties": {
                    "recipient": {"type": "string", "description": "Target recipient name, email address, or phone number."},
                    "subject": {"type": "string", "description": "Subject header line of the message or email."},
                    "purpose": {"type": "string", "description": "Specific intent or context (e.g. 'Laporan kemajuan proyek', 'Penawaran kerjasama', 'Follow up berkas MoU')."},
                    "key_points": {"type": "string", "description": "Key bullet points or data facts to mention."},
                    "tone": {"type": "string", "enum": ["formal", "friendly", "urgent", "persuasive"], "description": "Tone of voice (default: 'formal').", "default": "formal"},
                    "channel": {"type": "string", "enum": ["email", "wa", "tele"], "description": "Delivery channel (default: 'email').", "default": "email"},
                    "attachment_filenames": {"type": "array", "items": {"type": "string"}, "description": "Optional filenames in sandbox or outputs to attach."}
                },
                "required": ["recipient", "subject", "purpose"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "scan_code_bugs",
            "description": "Executed by Hunter (Bug Hunter & Code Auditor - Lantai 2). Scans source code for security vulnerabilities, syntax bugs, memory leaks, unhandled exceptions, and provides exact patch suggestions.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filepath": {"type": "string", "description": "Filepath in sandbox or project to audit."},
                    "code_snippet": {"type": "string", "description": "Optional raw code snippet to scan."}
                },
                "required": ["filepath"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "check_code_architecture",
            "description": "Executed by Arka (Software Architect & Build Checker - Lantai 2). Inspects software design, imports, dependency cycles, modular architecture, and verifies automated build status.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filepath": {"type": "string", "description": "Target file to inspect."},
                    "build_command": {"type": "string", "description": "Optional custom build/test command to execute."}
                },
                "required": ["filepath"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "bejo_executive_audit",
            "description": "Executed by Bos Bejo (General Manager - Lantai 3). Mandatory executive quality control protocol performed by Bos Bejo to verify subordinates' output files, zero-watermark compliance, completeness, and absence of bugs/placeholders before presenting the final report to Abah Kiki (Dewa).",
            "parameters": {
                "type": "object",
                "properties": {
                    "summary_of_work": {"type": "string", "description": "Concise executive overview of what was accomplished by the team."},
                    "files_produced": {"type": "array", "items": {"type": "string"}, "description": "List of output filenames created in outputs/ to be audited."},
                    "task_objective": {"type": "string", "description": "Original instruction or titah from Abah Kiki."}
                },
                "required": ["summary_of_work"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "search_cve_and_threat_intel",
            "description": "Executed by Hunter (Bug Hunter & Threat Intelligence - Lantai 2). Scans top-rated open-source cybersecurity databases, MITRE CVEs, and Telegram/OSINT threat feeds for known exploits, vulnerability advisories, and patches.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Vulnerability search keyword, CVE ID, or library name (e.g. 'Telegram RCE', 'FastAPI CVE', 'OpenSSL')."},
                    "target_software": {"type": "string", "description": "Target application, framework, or package name."}
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "clip_video_media",
            "description": "Executed by Vidi (Video Clipper & Media Specialist - Lantai 2). Cuts/trims video clips, converts aspect ratios (vertical 9:16 for Shorts/Reels/TikTok or 16:9), extracts audio MP3, and generates video thumbnails without watermark.",
            "parameters": {
                "type": "object",
                "properties": {
                    "video_path": {"type": "string", "description": "Path to source video file in outputs/ or sandbox/."},
                    "start_time": {"type": "number", "description": "Start timestamp in seconds.", "default": 0.0},
                    "end_time": {"type": "number", "description": "Optional end timestamp in seconds."},
                    "aspect_ratio": {"type": "string", "enum": ["original", "9:16", "16:9", "1:1"], "default": "original", "description": "Target video aspect ratio."},
                    "extract_audio": {"type": "boolean", "default": False, "description": "Set true to extract audio track to MP3."},
                    "output_filename": {"type": "string", "description": "Output filename (e.g. 'short_clip.mp4' or 'audio.mp3')."},
                    "generate_thumbnail": {"type": "boolean", "default": True, "description": "Generate image thumbnail PNG."}
                },
                "required": ["video_path"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "audit_bug_bounty_deep",
            "description": "Executed by Hunter & Vera (Bug Hunter & Security Auditor - Lantai 2 & 1). Deep security audit using OWASP Top 10 and Bug Bounty methodology (HackerOne/Bugcrowd standard): checks IDOR, SSRF, SQLi, Command Injection, XSS, Secret Leaks, and outputs CVSS score & reproduction PoC.",
            "parameters": {
                "type": "object",
                "properties": {
                    "target": {"type": "string", "description": "Target file path or domain/endpoint to audit."},
                    "target_type": {"type": "string", "enum": ["code", "url", "api"], "default": "code"},
                    "code_snippet": {"type": "string", "description": "Optional raw code snippet to analyze."}
                },
                "required": ["target"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "optimize_prompt_tokens",
            "description": "Executed by Token Saver & Context Optimizer. Analyzes token consumption, compresses redundant fluff and whitespace, truncates oversized tool outputs, and optimizes prompt payload to save token quota.",
            "parameters": {
                "type": "object",
                "properties": {
                    "text": {"type": "string", "description": "Text, conversation turns, or prompt to compress."},
                    "mode": {"type": "string", "enum": ["compress", "analyze"], "default": "compress"},
                    "max_tokens": {"type": "integer", "default": 1500, "description": "Target maximum tokens."}
                },
                "required": ["text"]
            }
        }
    }
]

def dispatch_tool(tool_name: str, arguments: Dict[str, Any]) -> str:
    """Dispatches a tool call safely and returns the stringified result."""
    func = TOOL_MAPPING.get(tool_name)
    if not func:
        return json.dumps({"status": "error", "error": f"Tool '{tool_name}' is not registered."})

    try:
        import inspect
        sig = inspect.signature(func)
        has_varkw = any(p.kind == inspect.Parameter.VAR_KEYWORD for p in sig.parameters.values())
        if not has_varkw:
            filtered_args = {k: v for k, v in arguments.items() if k in sig.parameters}
        else:
            filtered_args = arguments

        res = func(**filtered_args)
        if isinstance(res, str):
            return res
        return json.dumps(res, indent=2, ensure_ascii=False)
    except Exception as e:
        return json.dumps({"status": "error", "tool": tool_name, "error": str(e)})
